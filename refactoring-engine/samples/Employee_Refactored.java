public class Employee {

    private String name;

    private int age;

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public int getAge() {
        return age;
    }

    public void setAge(int age) {
        this.age = age;
    }

    public void displayEmployee() {
        System.out.println(this.name);
        this.age = 25;
        System.out.println(this.age);
    }
}
